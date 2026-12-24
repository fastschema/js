import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/**
 * Generates an array of page numbers to display in pagination.
 * Shows up to 7 page numbers with smart windowing around the current page.
 */
function getPageNumbers(currentPage: number, totalPages: number): number[] {
  return Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) {
      return i + 1;
    }
    if (currentPage <= 4) {
      return i + 1;
    }
    if (currentPage >= totalPages - 3) {
      return totalPages - 6 + i;
    }
    return currentPage - 3 + i;
  });
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-center gap-1"
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Previous page"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        <ChevronLeft className="size-4" />
      </Button>
      {pages.map((pageNum) => (
        <Button
          key={pageNum}
          variant={currentPage === pageNum ? "default" : "ghost"}
          size="sm"
          className="min-w-8"
          aria-current={currentPage === pageNum ? "page" : undefined}
          onClick={() => onPageChange(pageNum)}
        >
          {pageNum}
        </Button>
      ))}
      {totalPages > 7 && currentPage < totalPages - 3 && (
        <span className="text-muted-foreground px-2">...</span>
      )}
      {totalPages > 7 && (
        <Button
          variant="ghost"
          size="sm"
          className="min-w-8"
          onClick={() => onPageChange(totalPages)}
        >
          {totalPages}
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Next page"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        <ChevronRight className="size-4" />
      </Button>
    </nav>
  );
}
