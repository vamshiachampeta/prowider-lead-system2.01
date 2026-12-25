const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function submitEnquiry(data: {
  customerName: string;
  mobile: string;
  city: string;
  serviceId: string;
  description: string;
}) {
  const response = await fetch(`${API_URL}/api/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to submit enquiry");
  }

  return result;
}