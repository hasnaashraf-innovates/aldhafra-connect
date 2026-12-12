using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AlDhafraConnect.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class MergeRuwaisIntoAlDhannah : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Ruwais and Al Dhannah are the same place: move any business listed under Ruwais (Id 1)
            // to Al Dhannah (Id 2) before the Ruwais row is removed.
            migrationBuilder.Sql("UPDATE \"Businesses\" SET \"AreaId\" = 2 WHERE \"AreaId\" = 1;");

            migrationBuilder.DeleteData(
                table: "Areas",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.UpdateData(
                table: "Events",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "NoteAr", "NoteEn" },
                values: new object[] { "اقتراح: الأعمال المعروضة هنا من الظنة، ويمكنها إقامة منصة بيع في المهرجان. وهي ليست بائعين مؤكدين في المهرجان. ويمكن إضافة أعمال من ليوا وسائر مناطق الظفرة بالطريقة نفسها.", "Proposal: the businesses shown here are from Al Dhannah and could set up a stall at the festival. They are not confirmed festival vendors. Businesses from Liwa and other parts of Al Dhafra can be added in the same way." });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Areas",
                columns: new[] { "Id", "NameAr", "NameEn" },
                values: new object[] { 1, "الرويس", "Ruwais" });

            migrationBuilder.UpdateData(
                table: "Events",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "NoteAr", "NoteEn" },
                values: new object[] { "اقتراح تجريبي: الأعمال المعروضة هنا من الظنة والرويس، ويمكنها إقامة منصة بيع في المهرجان. وهي ليست بائعين مؤكدين في المهرجان. ويمكن إضافة أعمال من ليوا وسائر مناطق الظفرة بالطريقة نفسها.", "Pilot proposal: the businesses shown here are from Al Dhannah and Ruwais and could set up a stall at the festival. They are not confirmed festival vendors. Businesses from Liwa and other parts of Al Dhafra can be added in the same way." });
        }
    }
}
