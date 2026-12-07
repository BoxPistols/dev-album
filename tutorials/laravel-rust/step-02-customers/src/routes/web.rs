use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;
use laravel::routing::resource;

use crate::http::handlers::customers;

pub fn routes(route: &mut Router) {
    // 業務システムなので、開いてすぐ顧客の一覧を出す
    route.redirect("/", "/customers");
    resource!(customers);

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
