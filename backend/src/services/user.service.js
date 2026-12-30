const { Op } = require('sequelize');
const User = require('../models/user.model');
const UserToken = require('../models/user-token.model');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { sortFilterPagination } = require('../utils/pagination');
const userCacheService = require('../cache/user-cache.service');

class UserService {
  async create(data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    const user = await User.create(data);
    const userData = user.toJSON();
    delete userData.password;
    return userData;
  }

  async _verifyCredentials(email, password) {
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new Error('Invalid email or password');
    }

    if (!user.isActive) {
      throw new Error('Account disabled');
    }

    return user;
  }

  async _createUserSession(user) {
    const token = crypto.randomBytes(30).toString('hex');
    await UserToken.create({ userId: user.id, token });

    const userToCache = {
      id: user.id,
      name: user.name,
      email: user.email,
      isActive: user.isActive,
    };
    await userCacheService.addUserToCache(userToCache, token);

    const userData = user.toJSON();
    delete userData.password;

    return { user: userData, token };
  }

  async _revokeAllUserSessions(userId) {
    const existingTokens = await UserToken.findAll({
      where: { userId },
      attributes: ['token'],
    });
    const tokenStrings = existingTokens.map((entry) => entry.token).filter(Boolean);

    if (tokenStrings.length > 0) {
      await userCacheService.clearUserCache(tokenStrings);
    }

    await UserToken.destroy({ where: { userId } });
  }

  async login(email, password) {
    const user = await this._verifyCredentials(email, password);

    const activeTokenCount = await UserToken.count({ where: { userId: user.id } });
    if (activeTokenCount > 0) {
      return {
        alreadyLoggedIn: true,
        message:
          'You are already logged in on another device. Do you want to log out from the other device and log in here?',
      };
    }

    const session = await this._createUserSession(user);
    return { alreadyLoggedIn: false, ...session };
  }

  async loginFromOtherDevice(email, password) {
    const user = await this._verifyCredentials(email, password);
    await this._revokeAllUserSessions(user.id);
    const session = await this._createUserSession(user);
    return { alreadyLoggedIn: false, ...session };
  }

  async logout(token) {
    if (!token) return;
    await userCacheService.clearUserCache([token]);
    await UserToken.destroy({ where: { token } });
  }

  async findAll(query = {}) {
    const { page, limit, sort, sort_type, ...filters } = query;
    const sortData = { id: 'id', email: 'email', name: 'name' };
    
    const totalRecord = await User.count({ where: filters });
    const pagination = sortFilterPagination(page, limit, totalRecord, sortData, sort, sort_type);
    
    const rows = await User.findAll({
      where: filters,
      attributes: { exclude: ['password'] },
      order: pagination.sort,
      offset: pagination.start_from,
      limit: pagination.per_page
    });
      
    return {
      data: rows,
      total_count: totalRecord,
      prev_enable: pagination.prev_enable,
      next_enable: pagination.next_enable,
      total_pages: pagination.total_pages,
      per_page: pagination.per_page,
      page: pagination.page
    };
  }

  async findOne(id) {
    return User.findByPk(id);
  }

  async findAllForAdmin(query = {}) {
    const { page, limit, sort, sort_type, isActive, search } = query;
    const sortData = {
      id: 'id',
      name: 'name',
      email: 'email',
      age: 'age',
      createdAt: 'createdAt',
    };

    const filters = {};
    if (isActive !== undefined && isActive !== '') {
      filters.isActive = isActive === true || isActive === 'true';
    }
    if (typeof search === 'string' && search.trim() !== '') {
      const pattern = `%${search.trim()}%`;
      filters[Op.or] = [
        { name: { [Op.like]: pattern } },
        { email: { [Op.like]: pattern } },
      ];
    }

    const totalRecord = await User.count({ where: filters });
    const pagination = sortFilterPagination(
      page,
      limit,
      totalRecord,
      sortData,
      sort || 'createdAt',
      sort_type || 'desc'
    );

    const rows = await User.findAll({
      where: filters,
      attributes: { exclude: ['password'] },
      order: pagination.sort,
      offset: pagination.start_from,
      limit: pagination.per_page,
    });

    return {
      data: rows,
      total_count: totalRecord,
      prev_enable: pagination.prev_enable,
      next_enable: pagination.next_enable,
      total_pages: pagination.total_pages,
      per_page: pagination.per_page,
      page: pagination.page,
    };
  }

  async update(id, data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    await User.update(data, { where: { id } });
    return User.findByPk(id);
  }
}

module.exports = new UserService();
