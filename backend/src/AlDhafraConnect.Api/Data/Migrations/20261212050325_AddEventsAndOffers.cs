using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace AlDhafraConnect.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddEventsAndOffers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OfferAr",
                table: "Businesses",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OfferEn",
                table: "Businesses",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Events",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    NameEn = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    NameAr = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    DescriptionEn = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    DescriptionAr = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    NoteEn = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    NoteAr = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    IsPublished = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Events", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "BusinessEvent",
                columns: table => new
                {
                    BusinessesId = table.Column<int>(type: "integer", nullable: false),
                    EventsId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BusinessEvent", x => new { x.BusinessesId, x.EventsId });
                    table.ForeignKey(
                        name: "FK_BusinessEvent_Businesses_BusinessesId",
                        column: x => x.BusinessesId,
                        principalTable: "Businesses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BusinessEvent_Events_EventsId",
                        column: x => x.EventsId,
                        principalTable: "Events",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "Events",
                columns: new[] { "Id", "DescriptionAr", "DescriptionEn", "IsPublished", "NameAr", "NameEn", "NoteAr", "NoteEn", "Slug" },
                values: new object[] { 1, "مهرجان ليوا هو الحدث الأبرز في الظفرة ويستقطب الزوار إلى المنطقة. يساعد «الظفرة كونكت» الزوار على اكتشاف الأعمال المحلية الصغيرة والتواصل معها مباشرة، أثناء الزيارة وبعدها.", "Liwa Festival is Al Dhafra's premier event and brings many visitors to the region. Al Dhafra Connect helps visitors discover small local businesses and contact them directly, during the visit and afterwards.", true, "مهرجان ليوا", "Liwa Festival", "اقتراح تجريبي: الأعمال المعروضة هنا من الظنة والرويس، ويمكنها إقامة منصة بيع في المهرجان. وهي ليست بائعين مؤكدين في المهرجان. ويمكن إضافة أعمال من ليوا وسائر مناطق الظفرة بالطريقة نفسها.", "Pilot proposal: the businesses shown here are from Al Dhannah and Ruwais and could set up a stall at the festival. They are not confirmed festival vendors. Businesses from Liwa and other parts of Al Dhafra can be added in the same way.", "liwa-festival" });

            migrationBuilder.CreateIndex(
                name: "IX_BusinessEvent_EventsId",
                table: "BusinessEvent",
                column: "EventsId");

            migrationBuilder.CreateIndex(
                name: "IX_Events_Slug",
                table: "Events",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BusinessEvent");

            migrationBuilder.DropTable(
                name: "Events");

            migrationBuilder.DropColumn(
                name: "OfferAr",
                table: "Businesses");

            migrationBuilder.DropColumn(
                name: "OfferEn",
                table: "Businesses");
        }
    }
}
