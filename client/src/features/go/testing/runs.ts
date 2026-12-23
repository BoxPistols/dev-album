import type { RunSpec } from "../core/records";

export const RUNS = {
  failed: {
    step: "step-13-testing",
    cmd: "go test",
    patch: [{ file: "date.go", copyOf: "step-12-generics/date.go" }],
  },
  passed: { step: "step-13-testing", cmd: "go test -v -run Date" },
  all: { step: "step-13-testing", cmd: "go test" },
  noScheme: {
    step: "step-13-testing",
    cmd: "go test",
    patch: [
      {
        file: "fetch.go",
        from: ' || (full.Scheme != "http" && full.Scheme != "https")',
        to: "",
      },
    ],
  },
  noWait: {
    step: "step-13-testing",
    cmd: "go test",
    patch: [
      {
        file: "fetch.go",
        from: 'fmt.Errorf("%w: %w", errConnect, err)\n	}\n	if resp',
        to: "errConnect\n	}\n	if resp",
      },
    ],
  },
  firstUnread: {
    step: "step-13-testing",
    cmd: "go test",
    patch: [
      {
        file: "history.go",
        from: "	if !h.Read {\n		h.Read = true\n		h.Items = fresh\n		return 0\n	}\n",
        to: "",
      },
    ],
  },
} satisfies Record<string, RunSpec>;
