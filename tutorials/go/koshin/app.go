package main

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"path/filepath"
	"slices"
	"sync"
	"time"
)

// Appは、サイトの一覧と、覚えている記事を持つ。
type App struct {
	sitesPath   string
	historyPath string

	mu        sync.Mutex // 下の2つを読み書きする間、ロックする
	sites     []Site
	histories map[string]*History
}

// openAppは、フォルダに残っている一覧を読む。まだ無ければ、空の一覧から始める。
func openApp(dir string) (*App, error) {
	app := &App{
		sitesPath:   filepath.Join(dir, "sites.txt"),
		historyPath: filepath.Join(dir, "history.json"),
		histories:   map[string]*History{},
	}
	sites, err := readSites(app.sitesPath)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	app.sites = sites
	histories, err := loadJSON[map[string]*History](app.historyPath)
	if errors.Is(err, fs.ErrNotExist) {
		return app, nil
	}
	if err != nil {
		return nil, fmt.Errorf("%sを読めません: %w", app.historyPath, err)
	}
	app.histories = histories
	return app, nil
}

// SiteViewは、画面に渡すサイト1つ分。
type SiteView struct {
	Site
	Error string     `json:"error"`
	Items []ItemView `json:"items"`
}

// ItemViewは、画面に渡す記事1件。
type ItemView struct {
	Item
	Key string `json:"key"`
	Ago string `json:"ago"`
}

// viewは、いまの一覧を、画面に渡す形にする。
func (a *App) view() []SiteView {
	a.mu.Lock()
	defer a.mu.Unlock()
	now := time.Now()
	views := []SiteView{}
	for _, site := range a.sites {
		view := SiteView{Site: site, Items: []ItemView{}}
		if h := a.histories[site.URL]; h != nil {
			view.Error = h.Error
			for _, item := range h.Items {
				view.Items = append(view.Items, ItemView{item, item.key(), ago(item.Date, now)})
			}
		}
		views = append(views, view)
	}
	return views
}

// checkは、全部のサイトを確かめて、新しい記事の数を返す。
func (a *App) check(ctx context.Context) (int, error) {
	a.mu.Lock()
	sites := slices.Clone(a.sites)
	a.mu.Unlock()

	results := checkAll(ctx, sites) // 待つ間は、ロックしない
	if ctx.Err() != nil {
		return 0, ctx.Err()
	}

	a.mu.Lock()
	defer a.mu.Unlock()
	fresh := 0
	for _, result := range results {
		// 確かめている間に外したサイトは、足さない
		if a.has(result.Site.URL) {
			fresh += a.history(result.Site.URL).update(result)
		}
	}
	return fresh, saveJSON(a.historyPath, a.histories)
}

// addは、サイトを1つ足す。フィードを読めたときだけ足す。
func (a *App) add(ctx context.Context, address string) error {
	address, err := siteURL(address)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(ctx, siteTimeout)
	defer cancel()
	address, feed, err := discover(ctx, address)
	if err != nil {
		return err
	}
	site := Site{URL: address, Name: feed.Title}
	if site.Name == "" {
		site.Name = address
	}

	a.mu.Lock()
	defer a.mu.Unlock()
	if a.has(address) {
		return errKnown
	}
	if err := appendSite(a.sitesPath, site); err != nil {
		return err
	}
	a.sites = append(a.sites, site)
	a.history(address).update(Result{Site: site, Feed: feed})
	return saveJSON(a.historyPath, a.histories)
}

// removeは、サイトを1つ外す。
func (a *App) remove(address string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if !a.has(address) {
		return errNoSite
	}
	if err := removeSite(a.sitesPath, address); err != nil {
		return err
	}
	a.sites = slices.DeleteFunc(a.sites, func(site Site) bool { return site.URL == address })
	delete(a.histories, address)
	return saveJSON(a.historyPath, a.histories)
}

// markReadは、keyの記事を既読にする。keyが空なら、全部の記事を既読にする。
func (a *App) markRead(key string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	for _, history := range a.histories {
		for i := range history.Items {
			if key == "" || history.Items[i].key() == key {
				history.Items[i].Unread = false
			}
		}
	}
	return saveJSON(a.historyPath, a.histories)
}

// hasは、そのサイトが一覧にあるかどうかを返す。ロックしてから呼ぶ。
func (a *App) has(address string) bool {
	return slices.ContainsFunc(a.sites, func(site Site) bool { return site.URL == address })
}

// historyは、そのサイトの記録を返す。無ければ作る。ロックしてから呼ぶ。
func (a *App) history(address string) *History {
	if a.histories[address] == nil {
		a.histories[address] = &History{}
	}
	return a.histories[address]
}

// watchは、すぐに1回確かめ、そのあとはeveryごとに確かめる。
func (a *App) watch(ctx context.Context, every time.Duration) {
	ticker := time.NewTicker(every)
	defer ticker.Stop()
	for {
		fresh, err := a.check(ctx)
		if ctx.Err() != nil {
			return
		}
		if err != nil {
			fmt.Println("保存できませんでした:", err)
		}
		fmt.Printf("%s 新しい記事%d件\n", time.Now().Format("15:04"), fresh)
		select {
		case <-ticker.C:
		case <-ctx.Done():
			return
		}
	}
}
