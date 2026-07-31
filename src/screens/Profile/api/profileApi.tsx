import { axiosClient } from "../../../api/axios";

export interface ProfileImageAsset {
  uri: string;
  type?: string;
  name?: string;
}

export interface UpdateProfilePayload {
  phone_number: string;
  email: string;
  profileImage?: ProfileImageAsset | null;
  full_name?: string;
  address?: string;
}

export const updateProfile = async (accountId: string, payload: UpdateProfilePayload) => {
  const formData = new FormData();
  formData.append("phone_number", payload.phone_number);
  formData.append("email", payload.email);

  if (payload.full_name !== undefined) formData.append("full_name", payload.full_name);
  if (payload.address !== undefined) formData.append("address", payload.address);

  if (payload.profileImage) {
    // React Native's FormData expects this { uri, type, name } shape for files.
    formData.append("profile_image", {
      uri: payload.profileImage.uri,
      type: payload.profileImage.type || "image/jpeg",
      name: payload.profileImage.name || "profile.jpg",
    } as any);
  }

  const { data } = await axiosClient.put(`/auth/profile/${accountId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  if (data && data.success === false) {
    throw new Error(data.message || "Failed to update profile");
  }
  return data;
};