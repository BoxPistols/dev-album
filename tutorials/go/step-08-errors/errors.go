package main

import (
	"encoding/xml"
	"errors"
	"fmt"
	"io/fs"
)

var errNotFeed = errors.New("記事の一覧（フィード）ではありません")

// charsetErrorは、フィードに書いてある、UTF-8でない文字コードの名前。
type charsetError string

func (e charsetError) Error() string {
	return "charset " + string(e)
}

// reasonは、読めなかった理由を、画面に出す文にする。
func reason(err error) string {
	if errors.Is(err, fs.ErrNotExist) {
		return "ファイルがありません"
	}
	if charset, ok := errors.AsType[charsetError](err); ok {
		return fmt.Sprintf("文字コードが%sのフィードは読めません", string(charset))
	}
	if syntax, ok := errors.AsType[*xml.SyntaxError](err); ok {
		return fmt.Sprintf("%d行目で、フィードの書き方が壊れています", syntax.Line)
	}
	return err.Error()
}
