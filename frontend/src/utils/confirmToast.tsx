import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

export const useConfirmToast = () => {
  const { toast } = useToast();

  const confirm = (message: string, onConfirm: () => void, onCancel?: () => void) => {
    toast({
      title: "Confirm Action",
      description: message,
      variant: "default",
      duration: 5000,
      action: (
        <>
          <ToastAction
            altText="Cancel"
            onClick={() => {
              onCancel?.();
            }}
            className="bg-gray-200 text-gray-800 hover:bg-gray-300"
          >
            Cancel
          </ToastAction>
          <ToastAction
            altText="Confirm"
            onClick={() => {
              onConfirm();
            }}
            className="bg-red-500 text-white hover:bg-red-600"
          >
            Confirm
          </ToastAction>
        </>
      ),
    });
  };

  return { confirm };
};

