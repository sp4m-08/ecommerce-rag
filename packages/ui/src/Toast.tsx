import { Toaster, toast } from "sonner";

export { toast };

export function ScrawlToaster() {
  return (
    <Toaster
      position="bottom-left"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "scrawl-toast",
          title: "scrawl-toast__title",
          description: "scrawl-toast__desc",
          actionButton: "scrawl-toast__action",
        },
      }}
    />
  );
}
