export function showSubscriptionPopup(message: string) {
  window.dispatchEvent(
    new CustomEvent("subscription-error", {
      detail: { message },
    })
  );
}
