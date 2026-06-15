const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  EMAIL_IN_USE: 'An account with this email already exists.',
  TOKEN_EXPIRED: 'Your session expired. Please log in again.',
  INVALID_TOKEN: 'Your session is invalid. Please log in again.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait a moment and try again.',
  PROPOSAL_GENERATION_FAILED: 'AI generation failed. Make sure your profile is complete and try again.',
  ADZUNA_UNAVAILABLE: 'Job listings are temporarily unavailable. Please try again shortly.',
  PROFILE_INCOMPLETE: 'Please complete your profile (skills + desired role) to see match scores.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  CONFLICT: 'This resource already exists.',
  ALREADY_SAVED: 'This job is already in your tracker.',
  NOT_FOUND: 'The requested resource was not found.',
  FORBIDDEN: 'You do not have permission to do that.',
  INTERNAL_ERROR: 'Something went wrong on our end. Please try again in a moment.',
  SERVICE_UNAVAILABLE: 'A required service is temporarily unavailable. Please try again shortly.',
  FILE_TOO_LARGE: 'Resume must be 5 MB or smaller.',
  INVALID_FILE_TYPE: 'Only PDF and DOCX files are supported.',
  NO_FILE_UPLOADED: 'Please choose a resume file to upload.',
  RESUME_PARSE_FAILED: 'Could not read the resume. Make sure it is a text-based PDF or DOCX (image-only PDFs are not supported).',
  UPLOAD_ERROR: 'Upload failed. Please try again.',
};

export function getErrorMessage(code?: string, fallback?: string): string {
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return fallback ?? ERROR_MESSAGES.INTERNAL_ERROR;
}
