let current;
export function delivery() {
  if (current) return current;
  try {
    current = localStorage.getItem("lj.ameen.delivery");
  } catch {
    /* memory only */
  }
  return ["gulf", "egypt", "formal"].includes(current) ? current : "formal";
}
export function saveDelivery(value) {
  current = value;
  try {
    localStorage.setItem("lj.ameen.delivery", value);
  } catch {
    /* memory only */
  }
  window.dispatchEvent(new Event("lj-delivery"));
}
