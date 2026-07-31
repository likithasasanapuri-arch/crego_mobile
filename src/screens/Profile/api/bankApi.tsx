import { axiosClient } from "../../../api/axios";

/**
 * NOTE: These endpoint paths and payload shapes are placeholders mirroring
 * the web app's `realVerifyBank` / `realDeleteBank` (utils/mockKycApi.ts).
 * Update the URL and body keys below to match your actual backend contract.
 */

export interface VerifyBankPayload {
  ifscCode: string;
  accountNumber: string;
  name: string;
  bankName: string;
  accountId: string | number;
}

export const verifyBank = async ({
  ifscCode,
  accountNumber,
  name,
  bankName,
  accountId,
}: VerifyBankPayload) => {
  const { data } = await axiosClient.post("/auth/bank/verify", {
    ifsc_code: ifscCode,
    account_number: accountNumber,
    name,
    bank_name: bankName,
    account_id: accountId,
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to verify bank account.");
  }
  return data;
};

export const deleteBank = async (bankId: number) => {
  const { data } = await axiosClient.delete(`/auth/bank/${bankId}`);

  if (!data?.success) {
    throw new Error(data?.message || "Failed to delete bank account.");
  }
  return data;
};