use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum CustomerStatus {
    Prospect,
    Active,
    Inactive,
}

#[model]
pub struct Customer {
    pub id: u64,
    pub company_name: String,
    pub contact_name: String,
    pub email: String,
    pub phone: Option<String>,
    #[default]
    pub status: CustomerStatus,
    pub note: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Customer)]
pub struct CustomerFactory;

impl CustomerFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Customer> {
        let status = *fake.pick(&[
            CustomerStatus::Prospect,
            CustomerStatus::Active,
            CustomerStatus::Inactive,
        ]);

        create!(Customer {
            company_name: fake.company(),
            contact_name: fake.name(),
            email: fake.unique().email(),
            phone: fake.phone_number(),
            status,
        })
    }
}
