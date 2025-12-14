export interface RSSAuthor {
  name: string;
}

export interface RSSAttachment {
  url: string;
}

export interface RSSFeedItem {
  id: string;
  url: string;
  title: string;
  content_text: string;
  content_html?: string;
  date_published: string;
  authors: RSSAuthor[];
  tags?: string[];
  image?: string;
  attachments?: RSSAttachment[];
  isValidated?: boolean;
  validatedAt?: string | null;
  isNew?: boolean;
  validatedBy?: string | null;
  aiSummary?: NewsGist;
  aiMcq?: GeneratedMCQ;
}

export interface NewsGist {
  summary: string;
  keyPoints?: string[];
  tags?: string[];
  tone?: string;
  sentiment?: string;
  wordCount?: number;
  actionItems?: string[];
}

export interface GeneratedMCQ {
  question: string;
  options: string[];
  correctOption: number | string;
  explanation?: string;
  questionId?: string;
}

