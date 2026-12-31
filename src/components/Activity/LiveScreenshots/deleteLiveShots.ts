import { toast } from "sonner";
import { deleteLiveScreenshots } from "@/actions/live-screenshots/action";
import { actionErrorMessage } from "@/lib/actionErrors";

const DELETE_FAILED = "Could not delete the live screenshot. Please try again.";

/**
 * Deletes live screenshots and says how it went. The action re-renders the
 * day without them.
 */
export const deleteLiveShots = async (ids: number[]): Promise<void> => {
  try {
    const res = await deleteLiveScreenshots(ids);
    if (!res?.success) {
      toast.error(res?.message || DELETE_FAILED);
      return;
    }
    toast.success(
      ids.length === 1 ? "Live screenshot deleted" : "Live screenshots deleted",
    );
  } catch (error) {
    toast.error(actionErrorMessage(error, DELETE_FAILED));
  }
};
