using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using PlayerPerformance.Api.Configuration;

namespace PlayerPerformance.IntegrationTests.Configuration;

public sealed class LocalConfigurationTests
{
    // Spec 0003 AC-2 and AC-6: protected arguments are rejected before host startup.
    [Theory]
    [InlineData("--ConnectionStrings:DefaultConnection=synthetic-private-value", "Overriding local PostgreSQL configuration is not permitted.")]
    [InlineData("/PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE=synthetic-private-value", "Overriding local PostgreSQL configuration is not permitted.")]
    [InlineData("--BOOTSTRAP__FIRSTADMIN__PASSWORD=synthetic-private-value", "Bootstrap:FirstAdmin is reserved for the local bootstrap pipe.")]
    public void DevelopmentRejectsProtectedArgumentsWithoutEchoingValues(string argument, string message)
    {
        var error = Assert.Throws<InvalidOperationException>(() =>
            LocalConfiguration.ValidateProtectedArguments([argument], new DevelopmentEnvironment()));

        Assert.Equal(message, error.Message);
    }

    // Spec 0003 AC-6: even an empty ordinary configuration value cannot enable bootstrap.
    [Theory]
    [InlineData("Bootstrap:FirstAdmin", null)]
    [InlineData("Bootstrap:FirstAdmin:Password", "synthetic-private-value")]
    public void OrdinaryConfigurationCannotSupplyFirstAdministrator(string key, string? value)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            [key] = value
        }).Build();

        var error = Assert.Throws<InvalidOperationException>(() =>
            LocalConfiguration.ValidateBootstrapProviders(configuration));

        Assert.Equal("Bootstrap:FirstAdmin is reserved for the local bootstrap pipe.", error.Message);
    }

    private sealed class DevelopmentEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = Environments.Development;
        public string ApplicationName { get; set; } = "tests";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
