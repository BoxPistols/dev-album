// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixEscape: `package main

import (
	"fmt"
	"regexp"
)

func main() {
	linkTag := regexp.MustCompile("<link\\s[^>]*>")
	fmt.Println(linkTag.FindString("<head><link rel=alternate href=/feed></head>"))
}`,

  fixEscapeQuote: `package main

import (
	"fmt"
	"regexp"
)

func main() {
	linkTag := regexp.MustCompile('<link\\s[^>]*>')
	fmt.Println(linkTag.FindString("<head><link rel=alternate href=/feed></head>"))
}`,

  fixEscapeRaw: `package main

import (
	"fmt"
	"regexp"
)

func main() {
	linkTag := regexp.MustCompile(\`<link\\s[^>]*>\`)
	fmt.Println(linkTag.FindString("<head><link rel=alternate href=/feed></head>"))
}`,

  fixEscapeDouble: `package main

import (
	"fmt"
	"regexp"
)

func main() {
	linkTag := regexp.MustCompile("<link\\\\s[^>]*>")
	fmt.Println(linkTag.FindString("<head><link rel=alternate href=/feed></head>"))
}`,
};
