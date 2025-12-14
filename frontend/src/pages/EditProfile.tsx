import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosInstance";
import { Eye, EyeOff } from "lucide-react";

const EditProfile = () => {
  const { user, logout } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    password: "",
    confirmPassword: "",
  });

  const [initialFormData, setInitialFormData] = useState({
    fullName: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  useEffect(() => {
    if (user && !initialized) {
      const initial = {
        fullName: user.name || "",
        password: "",
        confirmPassword: "",
      };
      setFormData(initial);
      setInitialFormData(initial);
      setInitialized(true);
    }
  }, [user, initialized]);

  useEffect(() => {
    const changed =
      formData.fullName !== initialFormData.fullName ||
      formData.password !== "" ||
      formData.confirmPassword !== "";
    setIsChanged(changed);
  }, [formData, initialFormData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password && formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      await axiosInstance.patch("/auth/edit-profile", {
        fullName: formData.fullName,
        password: formData.password || undefined,
      });

      toast.success("Profile updated successfully!");
      logout(); // force re-login after profile update
    } catch (error) {
      toast.error("Failed to update profile");
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-14 px-6 bg-[#F1F9FF] min-h-screen">
      <Card className="shadow-xl border border-[#D0E7FF] bg-white rounded-2xl">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-semibold text-[#2196F3]">
            Update Your Profile
          </CardTitle>
          <p className="text-sm text-[#5A8BB0]">
            You can change your name or password here.
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label
                htmlFor="fullName"
                className="text-sm font-medium text-[#1B4E72]"
              >
                Full Name
              </Label>
              <Input
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                placeholder="Enter your full name"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-sm font-medium text-[#1B4E72]"
              >
                Email (read-only)
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={user?.email || ""}
                disabled
                className="bg-[#EAF3FB] cursor-not-allowed"
              />
            </div>

            <div className="space-y-2 relative">
              <Label
                htmlFor="password"
                className="text-sm font-medium text-[#1B4E72]"
              >
                New Password
              </Label>
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                placeholder="Leave blank to keep current password"
              />
              <button
                type="button"
                className="absolute right-3 top-[38px] text-[#5A8BB0] hover:text-[#2196F3] transition"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="space-y-2 relative">
              <Label
                htmlFor="confirmPassword"
                className="text-sm font-medium text-[#1B4E72]"
              >
                Confirm New Password
              </Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your new password"
              />
              <button
                type="button"
                className="absolute right-3 top-[38px] text-[#5A8BB0] hover:text-[#2196F3] transition"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <Button
              type="submit"
              className="w-full rounded-xl shadow-sm text-base py-6 bg-[#2196F3] hover:bg-[#1976D2] text-white"
              disabled={!isChanged}
            >
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default EditProfile;
