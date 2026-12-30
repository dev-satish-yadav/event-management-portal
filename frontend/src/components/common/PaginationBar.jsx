import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

function PaginationBar({
  page,
  totalPages,
  totalCount,
  itemLabel = 'item(s)',
  prevEnable,
  nextEnable,
  isLoading = false,
  className = '',
  onPrev,
  onNext,
}) {
  return (
    <div className={`pagination-bar ${className}`.trim()}>
      <span className="pagination-bar__info">
        Page {page} of {totalPages} · {totalCount} {itemLabel}
      </span>
      <div className="pagination-bar__actions">
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={!prevEnable || isLoading}
          onClick={onPrev}
        >
          <ChevronLeftIcon size={15} />
          <span>Previous</span>
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={!nextEnable || isLoading}
          onClick={onNext}
        >
          <span>Next</span>
          <ChevronRightIcon size={15} />
        </button>
      </div>
    </div>
  );
}

export default PaginationBar;
