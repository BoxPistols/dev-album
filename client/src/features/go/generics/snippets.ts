// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixInfer: `package main

import (
	"encoding/json"
	"fmt"
)

func decode[T any](text string) (T, error) {
	var value T
	err := json.Unmarshal([]byte(text), &value)
	return value, err
}

func main() {
	text := "{\\"駅前カフェ\\": 2}"
	counts, err := decode(text)
	if err != nil {
		panic(err)
	}
	fmt.Println(counts["駅前カフェ"], "件")
}`,

  fixInferType: `package main

import (
	"encoding/json"
	"fmt"
)

func decode[T any](text string) (T, error) {
	var value T
	err := json.Unmarshal([]byte(text), &value)
	return value, err
}

func main() {
	text := "{\\"駅前カフェ\\": 2}"
	counts, err := decode[map[string]int](text)
	if err != nil {
		panic(err)
	}
	fmt.Println(counts["駅前カフェ"], "件")
}`,

  fixInferAny: `package main

import (
	"encoding/json"
	"fmt"
)

func decode[T any](text string) (T, error) {
	var value T
	err := json.Unmarshal([]byte(text), &value)
	return value, err
}

func main() {
	text := "{\\"駅前カフェ\\": 2}"
	counts, err := decode[any](text)
	if err != nil {
		panic(err)
	}
	fmt.Println(counts["駅前カフェ"], "件")
}`,

  fixInferSlice: `package main

import (
	"encoding/json"
	"fmt"
)

func decode[T any](text string) (T, error) {
	var value T
	err := json.Unmarshal([]byte(text), &value)
	return value, err
}

func main() {
	text := "{\\"駅前カフェ\\": 2}"
	counts, err := decode[map[string]string](text)
	if err != nil {
		panic(err)
	}
	fmt.Println(counts["駅前カフェ"], "件")
}`,
};
