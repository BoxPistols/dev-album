/** この状態コードの返事に本文を付けると、new Responseがエラーになる */
const WITHOUT_BODY = [204, 205, 304];

/** 模擬のAPIの答えを、fetchが返す形にする */
export const apiResponse = ({ status, json }: { status: number; json: unknown }): Response =>
  new Response(WITHOUT_BODY.includes(status) ? null : JSON.stringify(json), {
    status,
    headers: { "content-type": "application/json" },
  });
