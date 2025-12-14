import axiosInstance from "./axiosInstance";

const AuthAPI = {
  login: async (data: any) => await axiosInstance.post("/auth/login", data),
  editProfile: async (data: any) =>
    await axiosInstance.patch("/auth/edit-profile", data),
  forgotPassword: async (email: string) =>
    await axiosInstance.post("/auth/forgot-password", { email }),
  // resetPassword: async(data: { token: string; password: string }) => await axiosInstance.post("/auth/reset-password", data),
  resetPassword: async (data: { token: string; password: string }) =>
    await axiosInstance.post(`/auth/reset-password/${data.token}`, {
      password: data.password,
    }),

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }) => await axiosInstance.post("/auth/change-password", data),
};

export default AuthAPI;
