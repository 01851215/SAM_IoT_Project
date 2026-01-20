import pandas as pd
import numpy as np
import seaborn as sns
import matplotlib.pyplot as plt
from scipy import stats

# --- Setup Visual Style ---
sns.set_theme(style="whitegrid", palette="muted")
plt.rcParams['figure.figsize'] = (12, 8)
plt.rcParams['font.family'] = 'sans-serif' 

print("--- Starting Deep Dive Analysis ---")

# 1. Load Data
try:
    df = pd.read_csv('sam_feedback.csv')
    df.columns = df.columns.str.strip()
    # Convert timestamp if it exists
    if 'timestamp' in df.columns:
        df['timestamp'] = pd.to_datetime(df['timestamp'])
    print(f"Data Loaded Successfully: {len(df)} rows")
except FileNotFoundError:
    print("ERROR: 'sam_feedback.csv' not found.")
    exit()

# Define Focus Groups for coloring
df['Focus_Group'] = df['rating'].apply(lambda x: 'High Focus (4-5)' if x >= 4 else 'Low Focus (1-3)')

# --- Chart 1: Pairwise Relationship Matrix ---
# *This mimics the student's complex matrix plot*
print("Generating Chart 1: Pairwise Relationship Matrix...")
vars_to_plot = ['temperature', 'humidity', 'illuminance', 'noise_level']
g = sns.pairplot(df, vars=vars_to_plot, hue='Focus_Group', diag_kind='kde', plot_kws={'alpha': 0.6})
g.fig.suptitle("Environmental Variables Pairwise Relationships", y=1.02)
plt.savefig('Deep_1_Pairplot_Matrix.png')
plt.close()

# --- Chart 2: Facet Grid Boxplots ---
# Detailed comparison of environment vs rating
print("Generating Chart 2: Detailed Boxplots...")
fig, axes = plt.subplots(2, 2, figsize=(16, 12))

sns.boxplot(x='rating', y='noise_level', data=df, ax=axes[0,0], palette="Purples")
axes[0,0].set_title('Noise Level vs User Rating')

sns.boxplot(x='rating', y='illuminance', data=df, ax=axes[0,1], palette="Oranges")
axes[0,1].set_title('Illuminance vs User Rating')

sns.boxplot(x='rating', y='temperature', data=df, ax=axes[1,0], palette="Reds")
axes[1,0].set_title('Temperature vs User Rating')

sns.boxplot(x='rating', y='humidity', data=df, ax=axes[1,1], palette="Blues")
axes[1,1].set_title('Humidity vs User Rating')

plt.tight_layout()
plt.savefig('Deep_2_Boxplots_By_Rating.png')
plt.close()

# --- Chart 3: Violin Plots ---
# *Shows data density/distribution better than boxplots*
print("Generating Chart 3: Violin Plots (Density Distribution)...")
fig, ax = plt.subplots(1, 2, figsize=(14, 6))
sns.violinplot(x='rating', y='noise_level', data=df, ax=ax[0], palette="cool")
ax[0].set_title('Noise Density Distribution by Rating')
sns.violinplot(x='rating', y='temperature', data=df, ax=ax[1], palette="cool")
ax[1].set_title('Temperature Density Distribution by Rating')
plt.savefig('Deep_3_Violin_Plots.png')
plt.close()

# --- Chart 4: Joint Plot (Hexbin) ---
# Scatter plot + Histograms combined
print("Generating Chart 4: Joint Distribution (Noise vs Light)...")
j = sns.jointplot(x='noise_level', y='illuminance', data=df, kind='hex', cmap='viridis')
j.fig.suptitle("Joint Distribution: Noise vs Illuminance", y=1.02)
plt.savefig('Deep_4_Joint_Plot.png')
plt.close()

# --- Chart 5: Time Series (If Timestamp exists) ---
if 'timestamp' in df.columns:
    print("Generating Chart 5: Normalized Time Series Trends...")
    plt.figure(figsize=(14, 6))
    # Normalize data to show trends on same scale
    from sklearn.preprocessing import MinMaxScaler
    scaler = MinMaxScaler()
    df_scaled = df.copy()
    df_scaled[['noise_level', 'illuminance', 'temperature']] = scaler.fit_transform(df[['noise_level', 'illuminance', 'temperature']])
    
    plt.plot(df['timestamp'], df_scaled['noise_level'], label='Noise (Scaled)', alpha=0.7)
    plt.plot(df['timestamp'], df_scaled['illuminance'], label='Light (Scaled)', alpha=0.7)
    plt.plot(df['timestamp'], df_scaled['temperature'], label='Temp (Scaled)', alpha=0.7)
    plt.legend()
    plt.title('Normalized Sensor Trends Over Time')
    plt.savefig('Deep_5_Time_Series.png')
    plt.close()

# --- Chart 6: 3D Scatter Plot ---
print("Generating Chart 6: 3D Environmental Analysis...")
fig = plt.figure(figsize=(10, 8))
ax = fig.add_subplot(111, projection='3d')

# Color map: Red = High Rating, Blue = Low Rating
p = ax.scatter(df['temperature'], df['noise_level'], df['illuminance'], c=df['rating'], cmap='coolwarm', s=60, edgecolors='w')
ax.set_xlabel('Temperature')
ax.set_ylabel('Noise Level')
ax.set_zlabel('Illuminance')
fig.colorbar(p, label='User Rating (1-5)')
plt.title('3D Analysis: Temp vs Noise vs Light')
plt.savefig('Deep_6_3D_Plot.png')
plt.close()

print("--- Analysis Complete ---")
print("Check your folder. 6 new chart images have been generated.")