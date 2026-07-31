export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

export interface Account {
  uuid: string;
  username: string;
  microsoft_refresh_token: string;
  xuid: string;
  is_active: boolean;
  added_at: string;
  skin_url?: string;
}

export interface AccountSummary {
  uuid: string;
  username: string;
  is_active: boolean;
  skin_url?: string;
}
