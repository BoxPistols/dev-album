use laravel::testing::prelude::*;

#[laravel::test]
async fn the_top_page_redirects_to_customers(app: Application) {
    app.get("/").await.assert_redirect_to("/customers");
}
