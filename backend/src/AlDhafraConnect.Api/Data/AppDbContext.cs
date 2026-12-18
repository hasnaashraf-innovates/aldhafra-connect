using AlDhafraConnect.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Area> Areas => Set<Area>();
    public DbSet<Business> Businesses => Set<Business>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Image> Images => Set<Image>();
    public DbSet<WhatsAppClick> WhatsAppClicks => Set<WhatsAppClick>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<BusinessOwner> BusinessOwners => Set<BusinessOwner>();
    public DbSet<SavedItem> SavedItems => Set<SavedItem>();
    public DbSet<ProductVote> ProductVotes => Set<ProductVote>();
    public DbSet<ProductReview> ProductReviews => Set<ProductReview>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>(e =>
        {
            e.Property(x => x.NameEn).HasMaxLength(100).IsRequired();
            e.Property(x => x.NameAr).HasMaxLength(100);
            e.HasData(SeedData.Categories);
        });

        modelBuilder.Entity<Area>(e =>
        {
            e.Property(x => x.NameEn).HasMaxLength(100).IsRequired();
            e.Property(x => x.NameAr).HasMaxLength(100);
            e.HasData(SeedData.Areas);
        });

        modelBuilder.Entity<Business>(e =>
        {
            e.Property(x => x.Slug).HasMaxLength(80).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();

            e.Property(x => x.NameEn).HasMaxLength(150).IsRequired();
            e.Property(x => x.NameAr).HasMaxLength(150);
            e.Property(x => x.DescriptionEn).HasMaxLength(2000).IsRequired();
            e.Property(x => x.DescriptionAr).HasMaxLength(2000);
            e.Property(x => x.ServiceAreaEn).HasMaxLength(500);
            e.Property(x => x.ServiceAreaAr).HasMaxLength(500);
            e.Property(x => x.WhatsAppNumber).HasMaxLength(20);
            e.Property(x => x.Instagram).HasMaxLength(100);
            e.Property(x => x.OfferEn).HasMaxLength(300);
            e.Property(x => x.OfferAr).HasMaxLength(300);

            // A business can be shown on several events, and an event lists several businesses.
            e.HasMany(x => x.Events).WithMany(x => x.Businesses).UsingEntity(j => j.ToTable("BusinessEvent"));

            e.Property(x => x.ConsentMethod).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.ConsentNote).HasMaxLength(500);

            e.HasOne(x => x.Category).WithMany(x => x.Businesses)
                .HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Area).WithMany(x => x.Businesses)
                .HasForeignKey(x => x.AreaId).OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.IsPublished, x.CategoryId, x.AreaId });

            // A business can only be published once the owner's consent is recorded.
            e.ToTable(t => t.HasCheckConstraint(
                "CK_Business_Published_Requires_Consent",
                "NOT \"IsPublished\" OR (\"ConsentDate\" IS NOT NULL AND \"ConsentMethod\" IS NOT NULL)"));

            // A published business needs at least one way to be contacted.
            e.ToTable(t => t.HasCheckConstraint(
                "CK_Business_Published_Requires_Contact",
                "NOT \"IsPublished\" OR \"WhatsAppNumber\" IS NOT NULL OR \"Instagram\" IS NOT NULL"));
        });

        modelBuilder.Entity<Event>(e =>
        {
            e.Property(x => x.Slug).HasMaxLength(80).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.NameEn).HasMaxLength(150).IsRequired();
            e.Property(x => x.NameAr).HasMaxLength(150);
            e.Property(x => x.DescriptionEn).HasMaxLength(2000).IsRequired();
            e.Property(x => x.DescriptionAr).HasMaxLength(2000);
            e.Property(x => x.NoteEn).HasMaxLength(1000);
            e.Property(x => x.NoteAr).HasMaxLength(1000);
            e.HasData(SeedData.Events);
        });

        modelBuilder.Entity<Product>(e =>
        {
            e.Property(x => x.NameEn).HasMaxLength(150).IsRequired();
            e.Property(x => x.NameAr).HasMaxLength(150);
            e.Property(x => x.DescriptionEn).HasMaxLength(2000).IsRequired();
            e.Property(x => x.DescriptionAr).HasMaxLength(2000);
            e.Property(x => x.PriceFrom).HasPrecision(10, 2);

            e.HasOne(x => x.Business).WithMany(x => x.Products)
                .HasForeignKey(x => x.BusinessId).OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => x.BusinessId);
        });

        modelBuilder.Entity<Image>(e =>
        {
            e.Property(x => x.Url).HasMaxLength(500).IsRequired();
            e.Property(x => x.CloudinaryPublicId).HasMaxLength(200).IsRequired();

            e.HasOne(x => x.Business).WithMany(x => x.Images)
                .HasForeignKey(x => x.BusinessId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany(x => x.Images)
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);

            // Each image belongs to exactly one business or one product.
            e.ToTable(t => t.HasCheckConstraint(
                "CK_Image_Belongs_To_One_Owner",
                "(\"BusinessId\" IS NOT NULL AND \"ProductId\" IS NULL) OR (\"BusinessId\" IS NULL AND \"ProductId\" IS NOT NULL)"));
        });

        modelBuilder.Entity<BusinessOwner>(e =>
        {
            e.Property(x => x.Email).HasMaxLength(254).IsRequired();
            e.HasIndex(x => x.Email).IsUnique();

            e.HasOne(x => x.Business).WithMany()
                .HasForeignKey(x => x.BusinessId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SavedItem>(e =>
        {
            e.Property(x => x.Email).HasMaxLength(254).IsRequired();
            e.HasIndex(x => x.Email);

            e.HasOne(x => x.Business).WithMany()
                .HasForeignKey(x => x.BusinessId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany()
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ProductVote>(e =>
        {
            e.Property(x => x.Email).HasMaxLength(254).IsRequired();
            e.HasIndex(x => new { x.Email, x.ProductId }).IsUnique();
            e.HasIndex(x => x.ProductId);

            e.HasOne(x => x.Product).WithMany()
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ProductReview>(e =>
        {
            e.Property(x => x.Email).HasMaxLength(254).IsRequired();
            e.Property(x => x.DisplayName).HasMaxLength(40).IsRequired();
            e.Property(x => x.Comment).HasMaxLength(1000);
            e.HasIndex(x => new { x.Email, x.ProductId }).IsUnique();
            e.HasIndex(x => x.ProductId);

            e.HasOne(x => x.Product).WithMany()
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<WhatsAppClick>(e =>
        {
            e.Property(x => x.Source).HasMaxLength(50);
            e.Property(x => x.Channel).HasMaxLength(20).IsRequired().HasDefaultValue("whatsapp");

            e.HasOne(x => x.Business).WithMany(x => x.WhatsAppClicks)
                .HasForeignKey(x => x.BusinessId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany(x => x.WhatsAppClicks)
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.SetNull);

            e.HasIndex(x => new { x.BusinessId, x.ClickedAt });
        });
    }
}
