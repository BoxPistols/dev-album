//! ブラウザとの受け渡し。文字列は、WebAssemblyのメモリの位置と長さで渡す。

use std::alloc::{Layout, alloc, dealloc};

/// JavaScriptが明細を書き込むための場所を確保する。確保できなければ空のポインタを返す
#[unsafe(no_mangle)]
pub extern "C" fn meisai_alloc(len: usize) -> *mut u8 {
    match Layout::array::<u8>(len) {
        // SAFETY: 大きさが0でないことを確かめてから確保する
        Ok(layout) if len > 0 => unsafe { alloc(layout) },
        _ => std::ptr::null_mut(),
    }
}

/// 明細を集計し、結果の位置（上位32ビット）と長さ（下位32ビット）を返す
///
/// # Safety
/// `ptr`は`meisai_alloc(len)`が返した、空でないポインタで、全体を書き込み済みであること
#[unsafe(no_mangle)]
pub unsafe extern "C" fn meisai_analyze(ptr: *const u8, len: usize) -> u64 {
    // SAFETY: 上の約束により、ptrからlenバイトは読める
    let bytes = unsafe { std::slice::from_raw_parts(ptr, len) };
    let json = crate::analyze(&String::from_utf8_lossy(bytes))
        .into_bytes()
        .into_boxed_slice();
    let len = json.len() as u64;
    // 所有権を手放し、JavaScriptがmeisai_freeを呼ぶまで残す
    let ptr = Box::into_raw(json) as *mut u8 as usize as u64;
    ptr << 32 | len
}

/// 受け渡しに使った場所を片付ける
///
/// # Safety
/// `ptr`と`len`は、`meisai_alloc`か`meisai_analyze`で受け取った組で、まだ片付けていないこと
#[unsafe(no_mangle)]
pub unsafe extern "C" fn meisai_free(ptr: *mut u8, len: usize) {
    if let Ok(layout) = Layout::array::<u8>(len)
        && len > 0
        && !ptr.is_null()
    {
        // SAFETY: 上の約束により、同じ大きさで確保した場所を1回だけ片付ける
        unsafe { dealloc(ptr, layout) }
    }
}
