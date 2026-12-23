// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixLock: `package main

import (
	"fmt"
	"slices"
	"sync"
)

type App struct {
	mu    sync.Mutex
	sites []string
}

func (a *App) has(name string) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return slices.Contains(a.sites, name)
}

func (a *App) add(name string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if !a.has(name) {
		a.sites = append(a.sites, name)
	}
}

func main() {
	app := &App{}
	app.add("駅前カフェ")
	fmt.Println(app.sites)
}`,

  fixLockInner: `package main

import (
	"fmt"
	"slices"
	"sync"
)

type App struct {
	mu    sync.Mutex
	sites []string
}

// hasは、ロックしてから呼ぶ。
func (a *App) has(name string) bool {
	return slices.Contains(a.sites, name)
}

func (a *App) add(name string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if !a.has(name) {
		a.sites = append(a.sites, name)
	}
}

func main() {
	app := &App{}
	app.add("駅前カフェ")
	fmt.Println(app.sites)
}`,

  fixLockRead: `package main

import (
	"fmt"
	"slices"
	"sync"
)

type App struct {
	mu    sync.RWMutex
	sites []string
}

func (a *App) has(name string) bool {
	a.mu.RLock()
	defer a.mu.RUnlock()
	return slices.Contains(a.sites, name)
}

func (a *App) add(name string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if !a.has(name) {
		a.sites = append(a.sites, name)
	}
}

func main() {
	app := &App{}
	app.add("駅前カフェ")
	fmt.Println(app.sites)
}`,

  fixLockOuter: `package main

import (
	"fmt"
	"slices"
	"sync"
)

type App struct {
	mu    sync.Mutex
	sites []string
}

func (a *App) has(name string) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return slices.Contains(a.sites, name)
}

func (a *App) add(name string) {
	if !a.has(name) {
		a.sites = append(a.sites, name)
	}
}

func main() {
	app := &App{}
	app.add("駅前カフェ")
	fmt.Println(app.sites)
}`,
};
