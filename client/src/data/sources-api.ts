// API設計マニュアルの、送信画面と検証の欄が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

const rfc = (
  number: number,
  title: string,
  quotes: string[],
  usedBy: string[],
): Source => ({
  id: `rfc-${number}`,
  title: `RFC ${number}: ${title}`,
  url: `https://datatracker.ietf.org/doc/html/rfc${number}`,
  kind: "standard",
  verifiedAt: "2026-12-24",
  quotes,
  usedBy,
});

export const API_SOURCES: Source[] = [
  rfc(
    9110,
    "HTTP Semantics",
    [
      "the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request",
      "The server generating a 401 response MUST send a WWW-Authenticate header field",
      "The origin server MUST generate an Allow header field in a 405 response",
      "The 304 (Not Modified) status code indicates that a conditional GET or HEAD request has been received",
    ],
    [
      "/api/basics/http",
      "/api/rest-design/http-methods",
      "/api/rest-design/status-codes",
      "/api/rest-design/request-response",
      "/api/rest-design/caching",
      "/api/build/auth",
      "/api/quality/debugging-tools",
    ],
  ),
  rfc(
    9111,
    "HTTP Caching",
    [
      "The max-age response directive indicates that the response is to be considered stale after its age is greater than the specified number of seconds",
      "The no-store response directive indicates that a cache MUST NOT store any part of either the immediate request or the response",
      "MUST NOT be used to satisfy any other request without forwarding it for validation",
    ],
    ["/api/rest-design/caching"],
  ),
  rfc(
    7396,
    "JSON Merge Patch",
    [
      "Null values in the merge patch are given special meaning to indicate the removal of existing values in the target.",
    ],
    ["/api/rest-design/http-methods"],
  ),
  rfc(
    9457,
    "Problem Details for HTTP APIs",
    [
      "Clients consuming problem details MUST ignore any such extensions that they don't recognize",
    ],
    ["/api/rest-design/error-handling", "/api/build/validation"],
  ),
  rfc(
    6585,
    "Additional HTTP Status Codes",
    [
      "MAY include a Retry-After header indicating how long to wait before making a new request",
    ],
    ["/api/build/rate-limiting"],
  ),
  rfc(
    6750,
    "The OAuth 2.0 Authorization Framework: Bearer Token Usage",
    [
      "The request requires higher privileges than provided by the access token.",
      "The access token provided is expired, revoked, malformed, or invalid for other reasons.",
    ],
    ["/api/build/auth"],
  ),
  rfc(
    8594,
    "The Sunset HTTP Header Field",
    [
      "The Sunset HTTP response header field allows a server to communicate the fact that a resource is expected to become unresponsive at a specific point in time.",
    ],
    ["/api/build/versioning"],
  ),
  rfc(
    9745,
    "The Deprecation HTTP Response Header Field",
    [
      "The Deprecation HTTP response header field allows a server to communicate to a client application that the resource in the context of the message will be or has been deprecated.",
    ],
    ["/api/build/versioning"],
  ),
  {
    id: "idempotency-key-draft",
    title:
      "IETF Internet-Draft: The Idempotency-Key HTTP Header Field（ドラフト）",
    url: "https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "If there is an attempt to reuse an idempotency key with a different request payload",
    ],
    usedBy: ["/api/rest-design/idempotency"],
  },
  {
    id: "openapi-3-1-0",
    title: "OpenAPI Specification 3.1.0",
    url: "https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.1.0.md",
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "The field name MUST begin with a forward slash",
      "Each template expression in the path MUST correspond to a path parameter",
      "The id MUST be unique among all operations described in the API.",
      "MUST contain at least one response code",
    ],
    usedBy: [
      "/api/openapi/document-structure",
      "/api/openapi/schema-components",
      "/api/openapi/swagger-ui",
    ],
  },
  {
    id: "openapi-3-2-1",
    title: "OpenAPI Specification 3.2.1",
    url: "https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.2.1.md",
    kind: "official-repo",
    verifiedAt: "2026-12-29",
    quotes: [
      "Patch release of the OpenAPI Specification 3.2.1",
      "at least one of the `components`, `paths`, or `webhooks` fields MUST be present",
      "The `example` field has been deprecated in favor of the JSON Schema `examples` keyword.",
    ],
    usedBy: [
      "/api/openapi/what-is-openapi",
      "/api/openapi/document-structure",
      "/api/openapi/schema-components",
    ],
  },
  {
    id: "ratelimit-headers-draft",
    title: "IETF Internet-Draft: RateLimit header fields for HTTP（ドラフト）",
    url: "https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/",
    kind: "standard",
    verifiedAt: "2026-12-29",
    quotes: [
      "quota policies defined by the server.",
      "This REQUIRED parameter value conveys the available quota under the identified policy",
    ],
    usedBy: ["/api/build/rate-limiting", "/api/quality/security"],
  },
];
