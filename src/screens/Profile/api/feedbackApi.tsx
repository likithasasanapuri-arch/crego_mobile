import { axiosClient } from "../../../api/axios";

export const submitFeedback = async (accountId: string | number, rating: number, comment: string) => {
  await axiosClient.post("/auth/feedback", {
    account_id: accountId,
    rating,
    comment,
  });
};