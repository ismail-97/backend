export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export interface ListQuery {
  page: number;
  limit: number;
  q?: string;
  sort?: string;
  order: 'asc' | 'desc';
}
