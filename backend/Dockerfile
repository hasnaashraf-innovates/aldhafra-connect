# Build context: the backend/ folder.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY global.json ./
COPY src/AlDhafraConnect.Api/AlDhafraConnect.Api.csproj src/AlDhafraConnect.Api/
RUN dotnet restore src/AlDhafraConnect.Api/AlDhafraConnect.Api.csproj
COPY src/ src/
RUN dotnet publish src/AlDhafraConnect.Api/AlDhafraConnect.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_ENVIRONMENT=Production
# The app listens on the port in the PORT environment variable when a host
# provides one (Render does); otherwise on 8080.
EXPOSE 8080
ENTRYPOINT ["dotnet", "AlDhafraConnect.Api.dll"]
