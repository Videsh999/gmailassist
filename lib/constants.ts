export const ACCOUNT_EMAIL = "videshthota889@gmail.com";
export const ACCOUNT_NAME = "Videsh";
export const DEMO_STORAGE_KEY = "gmail-assist-demo-v1";
export const TOKEN_COOKIE = "ga_gmail_tokens";
export const SESSION_COOKIE = "ga_session";
export const OAUTH_STATE_COOKIE = "ga_oauth_state";

export const LOGIN_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
];

export const VIP_SENDERS = [
  "priya.sharma@northstarlabs.com",
  "ceo@helixventures.io",
  "ananya.mehta@clientforge.com",
  "legal@brightpath.co",
  "arjun.nair@stripe.com",
];

export const SUPPORT_ISSUES = [
  "Refund",
  "Billing Dispute",
  "Delayed Order",
  "Account Access",
  "Technical Support",
  "Cancellation",
] as const;
