namespace PlayerPerformance.Infrastructure.Files;

public static class LocalPrivatePath
{
    public static string Resolve(string value, string contentRoot)
    {
        var path = Path.GetFullPath(value, contentRoot);
        var segments = path.Split(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        for (var index = 0; index < segments.Length; index++)
        {
            if (segments[index].Equals("wwwroot", StringComparison.OrdinalIgnoreCase) ||
                (index > 0 && segments[index].Equals("public", StringComparison.OrdinalIgnoreCase) &&
                    segments[index - 1].Equals("frontend", StringComparison.OrdinalIgnoreCase)))
                throw new InvalidOperationException("A local private path points into a publicly served directory.");
        }

        return path;
    }
}
