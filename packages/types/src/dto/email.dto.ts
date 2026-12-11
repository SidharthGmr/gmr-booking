/** One transactional email as the API recorded it - who it went to and how delivery fared. */
export interface sendEmailDto {
  id: number;
  userId: string;
  newsletterId: number | null;
  recipient: string;
  subject: string | null;
  htmlContent: string;
  emailResponse?: unknown | null;
  createdAt: Date | string | null;
  status: string | null;
  errorMessage: string | null;
  sentAt: Date | string | null;
}
