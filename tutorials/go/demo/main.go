//go:build js

// demoは、更新チェッカーをブラウザの中で動かす。講座の最初のページに埋め込む。
// ブラウザからほかのサイトは読めないので、通信とファイルの代わりだけをここで用意し、
// 残りはkoshinと同じファイルを使う。`pnpm build:go`で作る。
package main

import (
	"context"
	"io/fs"
	"net/url"
	"strings"
	"syscall/js"
	"time"
)

func readSites(string) ([]Site, error) {
	var favorites []Site
	for _, s := range sites {
		favorites = append(favorites, Site{URL: base + s.path + ".xml", Name: s.name})
	}
	return favorites, nil
}

func appendSite(string, Site) error         { return nil }
func removeSite(string, string) error       { return nil }
func saveJSON(string, any) error            { return nil }
func loadJSON[T any](string) (v T, _ error) { return v, fs.ErrNotExist }

// silentは、返事をしないようにしたサイト。
var silent = map[string]bool{}

func fetchFeed(ctx context.Context, address string) (Feed, error) {
	for _, s := range sites {
		if address != base+s.path+".xml" {
			continue
		}
		wait := time.After(s.delay)
		if silent[s.path] {
			wait = nil
		}
		select {
		case <-ctx.Done():
			return Feed{}, ctx.Err()
		case <-wait:
			return parseFeed(strings.NewReader(s.feed()))
		}
	}
	return Feed{}, errConnect
}

// discoverは、練習用のサイトなら、ページのURLでも受け付ける。
func discover(ctx context.Context, address string) (string, Feed, error) {
	page, _ := url.Parse(address)
	for _, s := range sites {
		if strings.TrimSuffix(strings.Trim(page.Path, "/"), ".xml") == s.path && page.Host == "localhost:9000" {
			address = base + s.path + ".xml"
			feed, err := fetchFeed(ctx, address)
			return address, feed, err
		}
	}
	return "", Feed{}, errDemo
}

type demoError struct{}

func (demoError) Error() string {
	return "この見本では、練習用のサイトだけを足せます（例: http://localhost:9000/cafe）"
}

var errDemo = demoError{}

func main() {
	app, _ := openApp("")
	handlers := map[string]func(input Input) error{
		"GET sites":    func(Input) error { return nil },
		"POST sites":   func(in Input) error { return app.add(context.Background(), in.URL) },
		"DELETE sites": func(in Input) error { return app.remove(in.URL) },
		"POST read":    func(in Input) error { return app.markRead(in.Key) },
		"POST check": func(Input) error {
			_, err := app.check(context.Background())
			return err
		},
		// ここから下は、見本だけの操作
		"POST post": func(in Input) error {
			find(in.Key).addPost()
			return nil
		},
		"POST silent": func(in Input) error {
			silent[in.Key] = !silent[in.Key]
			return nil
		},
	}
	// koshin(操作, {url, key}, 終わったら呼ぶ関数)
	js.Global().Set("koshin", js.FuncOf(func(_ js.Value, args []js.Value) any {
		handle, done := handlers[args[0].String()], args[2]
		input := Input{URL: text(args[1], "url"), Key: text(args[1], "key")}
		go func() {
			if err := handle(input); err != nil {
				done.Invoke(reason(err), nil)
				return
			}
			views := []any{}
			for _, view := range app.view() {
				views = append(views, map[string]any{
					"url": view.URL, "name": view.Name, "error": view.Error, "items": toJS(view.Items),
				})
			}
			done.Invoke(nil, views)
		}()
		return nil
	}))
	// koshinParse(フィードの文字, いまの時刻)は、フィードを読む。STEP 7の図が使う
	js.Global().Set("koshinParse", js.FuncOf(func(_ js.Value, args []js.Value) any {
		now := time.UnixMilli(int64(args[1].Float()))
		feed, err := parseFeed(strings.NewReader(args[0].String()))
		if err != nil {
			return map[string]any{"error": reason(err)}
		}
		items := []ItemView{}
		for _, item := range feed.Items {
			items = append(items, ItemView{item, item.key(), ago(item.Date, now)})
		}
		return map[string]any{"title": feed.Title, "items": toJS(items)}
	}))
	js.Global().Get("koshinReady").Invoke()
	select {}
}

// Inputは、画面から届く値。
type Input struct{ URL, Key string }

func text(input js.Value, name string) string {
	if value := input.Get(name); value.Type() == js.TypeString {
		return value.String()
	}
	return ""
}

func toJS(items []ItemView) []any {
	list := []any{}
	for _, item := range items {
		view := map[string]any{
			"title": item.Title, "url": item.URL, "unread": item.Unread, "key": item.Key, "ago": item.Ago,
		}
		if !item.Date.IsZero() {
			view["date"] = item.Date.UTC().Format(time.RFC3339)
		}
		list = append(list, view)
	}
	return list
}

func find(path string) *site {
	for _, s := range sites {
		if s.path == path {
			return s
		}
	}
	return nil
}
