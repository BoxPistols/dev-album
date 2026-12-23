package main

import (
	"encoding/json"
	"io"
	"io/fs"
	"net"
	"net/http"
)

// newServerは、画面のファイルと、画面から呼ばれるAPIを受け持つ。
func newServer(app *App, web fs.FS) http.Handler {
	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServerFS(web))
	mux.HandleFunc("GET /api/sites", func(w http.ResponseWriter, r *http.Request) {
		reply(w, app, nil)
	})
	mux.HandleFunc("POST /api/sites", func(w http.ResponseWriter, r *http.Request) {
		input, err := readInput(r)
		if err == nil {
			err = app.add(r.Context(), input.URL)
		}
		reply(w, app, err)
	})
	mux.HandleFunc("DELETE /api/sites", func(w http.ResponseWriter, r *http.Request) {
		input, err := readInput(r)
		if err == nil {
			err = app.remove(input.URL)
		}
		reply(w, app, err)
	})
	mux.HandleFunc("POST /api/check", func(w http.ResponseWriter, r *http.Request) {
		_, err := app.check(r.Context())
		reply(w, app, err)
	})
	mux.HandleFunc("POST /api/read", func(w http.ResponseWriter, r *http.Request) {
		input, err := readInput(r)
		if err == nil {
			err = app.markRead(input.Key)
		}
		reply(w, app, err)
	})
	return onlyLocal(http.NewCrossOriginProtection().Handler(mux))
}

// Inputは、画面から届くJSON。
type Input struct {
	URL string `json:"url"`
	Key string `json:"key"`
}

func readInput(r *http.Request) (Input, error) {
	return decodeJSON[Input](io.LimitReader(r.Body, 1<<20))
}

// replyは、いまの一覧か、失敗した理由を返す。
func reply(w http.ResponseWriter, app *App, err error) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": reason(err)})
		return
	}
	json.NewEncoder(w).Encode(app.view())
}

// onlyLocalは、localhost以外の名前で呼ばれたら断る。
func onlyLocal(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host, _, err := net.SplitHostPort(r.Host)
		if err == nil && (host == "localhost" || host == "127.0.0.1") {
			next.ServeHTTP(w, r)
			return
		}
		http.Error(w, "localhostから開いてください", http.StatusForbidden)
	})
}
