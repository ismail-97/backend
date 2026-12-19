import type { Paginated } from '../../common/pagination/index.js';

export interface MessageView {
  id: string;
  shipmentId: string;
  body: string;
  author: { id: string; name: string };
  createdAt: Date;
}

export interface ReadView {
  userId: string;
  name: string;
  lastReadAt: Date;
}

/** Newest first, with how far everyone has read. */
export type MessagePage = Paginated<MessageView> & { reads: ReadView[] };
