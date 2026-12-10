use app::models::{Customer, CustomerStatus};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_list_shows_customers_page_by_page(app: Application) -> laravel::Result<()> {
    Customer::factory().count(12).create().await?;

    app.get("/customers")
        .await
        .assert_inertia()
        .component("Customers/Index")
        .equals("customers.total", 12)
        .equals("customers.per_page", 10);

    Ok(())
}

#[laravel::test]
async fn the_list_filters_by_keyword_and_status(app: Application) -> laravel::Result<()> {
    create!(Customer::factory() {
        company_name: "Example Trading",
        status: CustomerStatus::Active,
    })
    .await?;
    create!(Customer::factory() {
        company_name: "Sample Works",
        status: CustomerStatus::Inactive,
    })
    .await?;

    app.get("/customers?q=Example&status=active")
        .await
        .assert_inertia()
        .equals("customers.total", 1)
        .equals("customers.data.0.company_name", "Example Trading");

    Ok(())
}

#[laravel::test]
async fn a_customer_can_be_registered(app: Application) {
    app.post("/customers")
        .form([
            ("company_name", "Example Trading"),
            ("contact_name", "Taro Example"),
            ("email", "Taro@Example.com"),
            ("phone", ""),
            ("status", "prospect"),
            ("note", ""),
        ])
        .await
        .assert_redirect_to("/customers");

    app.assert_database_has(
        "customers",
        json!({ "email": "taro@example.com", "status": "prospect", "phone": null }),
    )
    .await;
}

#[laravel::test]
async fn registering_rejects_missing_and_duplicate_values(app: Application) -> laravel::Result<()> {
    create!(Customer::factory() { email: "taken@example.com" }).await?;

    app.post("/customers")
        .form([
            ("company_name", ""),
            ("contact_name", "Taro Example"),
            ("email", "taken@example.com"),
            ("status", "unknown"),
        ])
        .await
        .assert_invalid(&["company_name", "email", "status"])
        .assert_valid(&["contact_name"])
        .assert_invalid_messages(&[
            ("company_name", "会社名を入力してください。"),
            ("email", "このメールアドレスはすでに登録されています。"),
        ]);

    app.assert_database_count("customers", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_customer_can_be_updated_keeping_its_own_email(app: Application) -> laravel::Result<()> {
    let customer = create!(Customer::factory() { email: "keep@example.com" }).await?;

    app.put(&format!("/customers/{}", customer.id))
        .form([
            ("company_name", "Renamed Trading"),
            ("contact_name", "Hanako Example"),
            ("email", "keep@example.com"),
            ("phone", "03-0000-0000"),
            ("status", "active"),
            ("note", "Moved to the new office."),
        ])
        .await
        .assert_redirect_to("/customers");

    app.assert_database_has(
        "customers",
        json!({ "id": customer.id, "company_name": "Renamed Trading", "status": "active" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn a_customer_can_be_deleted(app: Application) -> laravel::Result<()> {
    let customer = Customer::factory().create().await?;

    app.delete(&format!("/customers/{}", customer.id))
        .await
        .assert_redirect_to("/customers");

    app.assert_model_missing(&customer).await;

    Ok(())
}

#[laravel::test]
async fn an_unknown_customer_returns_not_found(app: Application) {
    app.get("/customers/999/edit").await.assert_not_found();
}
