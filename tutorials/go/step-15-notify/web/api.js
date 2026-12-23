/** Goのサーバーを呼ぶ。返ってくるのは、いつも最新の一覧 */
export async function call(method, path, input) {
  const response = await fetch(`/api/${path}`, {
    method,
    body: input && JSON.stringify(input),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}
