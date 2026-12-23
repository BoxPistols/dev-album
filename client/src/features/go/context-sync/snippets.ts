// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixCancel: `package main

import (
	"context"
	"fmt"
	"time"
)

// fetchは、返事に0.1秒かかるサイトの代わり。
func fetch(ctx context.Context) (string, error) {
	select {
	case <-time.After(100 * time.Millisecond):
		return "読めました", nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	text, err := fetch(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(text)
}`,

  fixCancelNow: `package main

import (
	"context"
	"fmt"
	"time"
)

// fetchは、返事に0.1秒かかるサイトの代わり。
func fetch(ctx context.Context) (string, error) {
	select {
	case <-time.After(100 * time.Millisecond):
		return "読めました", nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	cancel()
	text, err := fetch(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(text)
}`,

  fixCancelBlank: `package main

import (
	"context"
	"fmt"
	"time"
)

// fetchは、返事に0.1秒かかるサイトの代わり。
func fetch(ctx context.Context) (string, error) {
	select {
	case <-time.After(100 * time.Millisecond):
		return "読めました", nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

func main() {
	ctx, _ := context.WithTimeout(context.Background(), time.Second)
	text, err := fetch(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(text)
}`,

  fixCancelDefer: `package main

import (
	"context"
	"fmt"
	"time"
)

// fetchは、返事に0.1秒かかるサイトの代わり。
func fetch(ctx context.Context) (string, error) {
	select {
	case <-time.After(100 * time.Millisecond):
		return "読めました", nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	text, err := fetch(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(text)
}`,
};
