// MOCK: replace with the chosen virtual try-on provider's API call.
export async function generateTryOn({ productId }) {
  return {
    status: 'mock',
    productId,
    resultUrl: null,
    note: 'No AI provider connected yet. A real preview is an estimate, not a fit guarantee.',
  };
}
