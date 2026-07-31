import { axiosClient } from "../../../api/axios";

export interface AddressForm {
  label: string;
  flat: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface AddressRecord extends AddressForm {
  id: number | string;
}

export const createAddress = async (
  accountId: string,
  payload: AddressForm
): Promise<AddressRecord> => {
  const { data } = await axiosClient.post(`/auth/profile/${accountId}/addresses`, payload);
  if (!data?.success) {
    throw new Error(data?.message || "Failed to save address");
  }
  return data.data as AddressRecord;
};

export const updateAddress = async (
  accountId: string,
  addressId: string | number,
  payload: AddressForm
): Promise<AddressRecord> => {
  const { data } = await axiosClient.put(
    `/auth/profile/${accountId}/addresses/${addressId}`,
    payload
  );
  if (!data?.success) {
    throw new Error(data?.message || "Failed to save address");
  }
  return data.data as AddressRecord;
};

export const deleteAddress = async (accountId: string, addressId: string | number) => {
  const { data } = await axiosClient.delete(`/auth/profile/${accountId}/addresses/${addressId}`);
  if (!data?.success) {
    throw new Error(data?.message || "Failed to delete address");
  }
  return data;
};