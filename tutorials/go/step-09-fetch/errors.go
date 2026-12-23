package main

import (
	"encoding/xml"
	"errors"
	"fmt"
)

var (
	errNotFeed = errors.New("記事の一覧（フィード）ではありません")
	errConnect = errors.New("サイトにつながりませんでした")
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
	if errors.Is(err, errConnect) {
		return errConnect.Error()
	}
	return err.Error()
}
