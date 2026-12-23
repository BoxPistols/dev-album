package main

import (
	"context"
	"encoding/xml"
	"errors"
	"fmt"
)

var (
	errNotFeed = errors.New("記事の一覧（フィード）ではありません")
	errNoFeed  = errors.New("このサイトのフィードは見つかりませんでした")
	errConnect = errors.New("サイトにつながりませんでした")
	errBadURL  = errors.New("https://で始まる、サイトのURLを入れてください")
	errKnown   = errors.New("このサイトは、もう入っています")
	errNoSite  = errors.New("そのサイトは、一覧にありません")
)

// statusErrorは、サイトが返した番号。200番台でないときに使う。
type statusError int

func (e statusError) Error() string {
	return fmt.Sprintf("status %d", int(e))
}

// charsetErrorは、フィードに書いてある、UTF-8でない文字コードの名前。
type charsetError string

func (e charsetError) Error() string {
	return "charset " + string(e)
}

// reasonは、読めなかった理由を、画面に出す文にする。
func reason(err error) string {
	if status, ok := errors.AsType[statusError](err); ok {
		if status == 404 {
			return "ページが見つかりません（404）"
		}
		return fmt.Sprintf("サイトが、ページの代わりに%d番を返しました", int(status))
	}
	if charset, ok := errors.AsType[charsetError](err); ok {
		return fmt.Sprintf("文字コードが%sのフィードは読めません", string(charset))
	}
	if syntax, ok := errors.AsType[*xml.SyntaxError](err); ok {
		return fmt.Sprintf("%d行目で、フィードの書き方が壊れています", syntax.Line)
	}
	switch {
	case errors.Is(err, context.DeadlineExceeded):
		return fmt.Sprintf("%d秒待っても、返事がありませんでした", int(siteTimeout.Seconds()))
	case errors.Is(err, errConnect):
		return errConnect.Error()
	default:
		return err.Error()
	}
}
