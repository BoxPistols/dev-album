// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixDeadlock: `package main

import "fmt"

func main() {
	done := make(chan string)
	done <- "駅前カフェ"
	fmt.Println(<-done)
}`,

  fixDeadlockSwap: `package main

import "fmt"

func main() {
	done := make(chan string)
	fmt.Println(<-done)
	done <- "駅前カフェ"
}`,

  fixDeadlockGo: `package main

import "fmt"

func main() {
	done := make(chan string)
	go func() {
		done <- "駅前カフェ"
	}()
	fmt.Println(<-done)
}`,

  fixDeadlockBuffer: `package main

import "fmt"

func main() {
	done := make(chan string, 1)
	done <- "駅前カフェ"
	fmt.Println(<-done)
}`,
};
