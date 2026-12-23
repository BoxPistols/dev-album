// practiceは、更新チェッカーを試すための、練習用のサイト。
// 動かしている間だけ、このPCの中の http://localhost:9000 で開く。
package main

import (
	"fmt"
	"html"
	"log"
	"net/http"
	"time"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", showHome)
	for _, s := range sites {
		mux.HandleFunc("GET /"+s.path, s.showPage)
		mux.HandleFunc("GET /"+s.path+".xml", s.showFeed)
		mux.HandleFunc("POST /"+s.path, func(w http.ResponseWriter, r *http.Request) {
			fmt.Printf("%sに「%s」を足しました\n", s.name, s.addPost())
			http.Redirect(w, r, "/", http.StatusSeeOther)
		})
	}
	// フィードの無い、ふつうのページ
	mux.HandleFunc("GET /about.html", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, page("このサイトについて", "<p>フィードの無いページです。</p>"))
	})
	// いつまでも返事をしないページ
	mux.HandleFunc("GET /silent.xml", func(w http.ResponseWriter, r *http.Request) {
		<-r.Context().Done()
	})

	fmt.Println("練習用のサイト: http://localhost:9000")
	fmt.Println("止めるときは Ctrl+C")
	log.Fatal(http.ListenAndServe("127.0.0.1:9000", mux))
}

func showHome(w http.ResponseWriter, r *http.Request) {
	body := "<p>「記事を足す」を押してから、更新チェッカーで確かめると、新しい記事が出ます。</p><ul>"
	for _, s := range sites {
		body += fmt.Sprintf(`<li><a href="/%s">%s</a><form method="post" action="/%s"><button>記事を足す</button></form></li>`, s.path, s.name, s.path)
	}
	fmt.Fprint(w, page("練習用のサイト", body+"</ul>"))
}

func (s *site) showPage(w http.ResponseWriter, r *http.Request) {
	mu.Lock()
	defer mu.Unlock()
	body := `<link rel="alternate" type="application/rss+xml" href="/` + s.path + `.xml"><ul>`
	for i, p := range s.posts {
		body += fmt.Sprintf(`<li id="%d">%s</li>`, len(s.posts)-i, html.EscapeString(p.title))
	}
	fmt.Fprint(w, page(s.name, body+"</ul>"))
}

func (s *site) showFeed(w http.ResponseWriter, r *http.Request) {
	time.Sleep(s.delay)
	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	fmt.Fprint(w, s.feed())
}

func page(title, body string) string {
	return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
		`<title>` + title + `</title><style>:root{color-scheme:light dark}` +
		`body{max-width:40rem;margin:2rem auto;padding:0 1rem;font:16px/1.8 system-ui}` +
		`button{min-height:44px;padding:0 1rem;font:inherit}li{margin:1rem 0}</style>` +
		`<h1>` + title + `</h1>` + body
}
