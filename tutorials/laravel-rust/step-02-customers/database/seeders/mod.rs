use laravel::db::seeder;
use laravel::model::create;

use crate::models::{Customer, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    create!(User::factory() {
        name: "Test User",
        email: "test@example.com",
    })
    .await?;

    Customer::factory().count(30).create().await?;

    Ok(())
}
