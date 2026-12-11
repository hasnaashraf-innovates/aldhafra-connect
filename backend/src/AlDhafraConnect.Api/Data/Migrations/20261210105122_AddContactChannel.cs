using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AlDhafraConnect.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddContactChannel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Channel",
                table: "WhatsAppClicks",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "whatsapp");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsAppNumber",
                table: "Businesses",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Business_Published_Requires_Contact",
                table: "Businesses",
                sql: "NOT \"IsPublished\" OR \"WhatsAppNumber\" IS NOT NULL OR \"Instagram\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Business_Published_Requires_Contact",
                table: "Businesses");

            migrationBuilder.DropColumn(
                name: "Channel",
                table: "WhatsAppClicks");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsAppNumber",
                table: "Businesses",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true);
        }
    }
}
