use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::{Customer, CustomerStatus};

const PER_PAGE: u64 = 10;

#[laravel::query]
#[derive(Serialize)]
pub struct CustomerFilters {
    #[validate(max_length(100))]
    q: Option<String>,
    status: Option<CustomerStatus>,
}

// 登録と編集でemailの重複チェックの対象が違うので、入力の型を分ける...
#[laravel::input(fills = Customer)]
#[validate(anyone)]
pub struct NewCustomer {
    #[validate(
        required.message("会社名を入力してください。"),
        max_length(255).message("会社名は:max文字以内で入力してください。")
    )]
    pub company_name: String,
    #[validate(
        required.message("担当者名を入力してください。"),
        max_length(255).message("担当者名は:max文字以内で入力してください。")
    )]
    pub contact_name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("メールアドレスを入力してください。"),
        email.message("メールアドレスの形式で入力してください。"),
        unique(Customer::email).message("このメールアドレスはすでに登録されています。")
    )]
    pub email: String,
    #[validate(max_length(20).message("電話番号は:max文字以内で入力してください。"))]
    pub phone: Option<String>,
    #[validate(invalid = "状態を選んでください。")]
    pub status: CustomerStatus,
    #[validate(max_length(2000).message("メモは:max文字以内で入力してください。"))]
    pub note: Option<String>,
}

#[laravel::input(fills = Customer)]
#[validate(anyone)]
pub struct EditCustomer {
    #[validate(
        required.message("会社名を入力してください。"),
        max_length(255).message("会社名は:max文字以内で入力してください。")
    )]
    pub company_name: String,
    #[validate(
        required.message("担当者名を入力してください。"),
        max_length(255).message("担当者名は:max文字以内で入力してください。")
    )]
    pub contact_name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("メールアドレスを入力してください。"),
        email.message("メールアドレスの形式で入力してください。"),
        unique(Customer::email, ignore = route("customer"))
            .message("このメールアドレスはすでに登録されています。")
    )]
    pub email: String,
    #[validate(max_length(20).message("電話番号は:max文字以内で入力してください。"))]
    pub phone: Option<String>,
    #[validate(invalid = "状態を選んでください。")]
    pub status: CustomerStatus,
    #[validate(max_length(2000).message("メモは:max文字以内で入力してください。"))]
    pub note: Option<String>,
}

pub async fn index(Query(filters): Query<CustomerFilters>) -> laravel::Result<Page> {
    let customers = Customer::query()
        .filter(filters.q.as_ref().map(|term| {
            Customer::company_name.contains(term)
                | Customer::contact_name.contains(term)
                | Customer::email.contains(term)
        }))
        .filter(filters.status.map(|status| Customer::status.eq(status)))
        .order_by(Customer::id.desc())
        .paginate(PER_PAGE)
        .await?
        .appends(&filters);

    Ok(inertia::render("Customers/Index", props! { customers, filters }))
}

pub async fn create() -> Page {
    inertia::render("Customers/Create", props! {})
}

pub async fn store(Valid(input): Valid<NewCustomer>) -> laravel::Result<Redirect> {
    create!(Customer { ..input }).await?;

    inertia::flash("toast", "顧客を登録しました。")?;

    Ok(redirect!(index))
}

pub async fn edit(customer: Customer) -> Page {
    inertia::render("Customers/Edit", props! { customer })
}

pub async fn update(mut customer: Customer, Valid(input): Valid<EditCustomer>) -> laravel::Result<Redirect> {
    update!(customer { ..input }).await?;

    inertia::flash("toast", "顧客の情報を更新しました。")?;

    Ok(redirect!(index))
}

pub async fn destroy(customer: Customer) -> laravel::Result<Redirect> {
    customer.delete().await?;

    inertia::flash("toast", "顧客を削除しました。")?;

    Ok(redirect!(index))
}
