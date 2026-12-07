use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("customers", |table| {
            table.id();
            table.string("company_name");
            table.string("contact_name");
            table.string("email").unique();
            table.string("phone").length(20).nullable();
            table
                .enumeration("status", ["prospect", "active", "inactive"])
                .default("prospect")
                .index();
            table.text("note").nullable();
            table.timestamps();
        })
        .await
}
