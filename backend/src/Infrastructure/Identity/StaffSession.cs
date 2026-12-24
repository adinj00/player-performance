using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace PlayerPerformance.Infrastructure.Identity;

internal sealed class StaffSession
{
    public Guid Id { get; init; }
    public Guid UserId { get; init; }
    public required Guid[] BrowserIds { get; init; }
    public DateTimeOffset CreatedUtc { get; init; }
    public DateTimeOffset ExpiresUtc { get; init; }
    public DateTimeOffset? EndedUtc { get; init; }
}

internal sealed class StaffSessionConfiguration : IEntityTypeConfiguration<StaffSession>
{
    public void Configure(EntityTypeBuilder<StaffSession> builder)
    {
        builder.ToTable("staff_sessions", table =>
            table.HasCheckConstraint("ck_staff_sessions_browser_ids_not_empty", "cardinality(browser_ids) > 0"));
        builder.HasKey(session => session.Id);
        builder.Property(session => session.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(session => session.UserId).HasColumnName("user_id");
        builder.Property(session => session.BrowserIds).HasColumnName("browser_ids").IsRequired();
        builder.Property(session => session.CreatedUtc).HasColumnName("created_utc");
        builder.Property(session => session.ExpiresUtc).HasColumnName("expires_utc");
        builder.Property(session => session.EndedUtc).HasColumnName("ended_utc");
        builder.HasIndex(session => session.BrowserIds).HasMethod("gin");
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(session => session.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
