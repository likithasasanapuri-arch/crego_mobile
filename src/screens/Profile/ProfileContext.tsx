import { createContext, useContext } from "react";

export interface ProfileData {
  user: Record<string, any>;
  banks: any[];
  addresses: any[];
  wallet: Record<string, any>;
  loading: boolean;
  refetch: () => Promise<void> | void;
}

export const ProfileCtx = createContext<ProfileData>({
  user: {},
  banks: [],
  addresses: [],
  wallet: {},
  loading: false,
  refetch: () => {},
});

export const useProfileData = () => useContext(ProfileCtx);